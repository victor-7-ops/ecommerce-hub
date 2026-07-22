# E-Commerce Order Automation Hub

A portfolio demo of a unified order + inventory automation system for merchants selling across
multiple channels — Shopify, Lazada, TikTok Shop, and Facebook Shop.

**Live idea:** every platform ships order webhooks with a different field-naming convention and
payload shape. This app centralizes them behind one normalization layer, one inventory ledger,
and one dashboard, so operations doesn't have to babysit four separate seller centers.

## Important: this is a simulated-integration demo

There are no live Shopify/Lazada/TikTok/Facebook accounts wired up here — that would require
approved developer apps and real store credentials, which isn't practical for a portfolio piece.
Standard, honest portfolio practice: **the platform webhooks are simulated** (`lib/platformSimulator.ts`
generates realistic, platform-shaped payloads and posts them to the real webhook endpoints).

What *is* real and fully functional:
- The webhook endpoints (`/api/webhooks/[platform]`) — they accept and process a payload in each
  platform's actual field-naming shape exactly as their real APIs would send it.
- The normalization layer (`lib/normalizeOrder.ts`) that maps 4 divergent shapes into one schema.
- The full order → inventory deduction → oversell detection → notification pipeline.
- The dashboard, inventory management, and analytics views, all reading from a real Postgres
  (Supabase) database.

Swapping the simulator for real webhooks later is a matter of pointing each platform's webhook
config at `/api/webhooks/{platform}` and adding signature verification — the downstream pipeline
doesn't change.

## Stack

- Next.js 14 (App Router, TypeScript)
- Supabase (Postgres + `@supabase/supabase-js`)
- Tailwind CSS
- Recharts for analytics charts
- Resend for transactional email (optional — mocked if no API key)

## Project structure

```
app/
  api/
    webhooks/[platform]/         POST — receives + normalizes a platform order
    simulator/generate-order/    POST — generates + posts a fake order
    orders/                      GET (list), GET/PATCH [id], GET [id]/packing-slip
    products/                    GET (list), POST [id]/adjust-stock, GET low-stock
    analytics/summary/           GET — aggregated dashboard metrics
  dashboard/                     Orders table, order detail, inventory, analytics, simulator
  page.tsx                       Landing page
lib/
  platformSimulator.ts           Realistic fake order generator, per-platform payload shapes
  normalizeOrder.ts               Maps each platform's raw payload to one canonical schema
  orderService.ts                 Shared order-intake pipeline (webhook + simulator both use it)
  supabaseClient.ts                Client/service Supabase wrappers, safe to import with no env vars
  mailer.ts                        Resend wrapper, no-ops to console log without RESEND_API_KEY
supabase/
  schema.sql                       Full table definitions + seed platforms
scripts/
  seed.ts                          Seeds demo products + 65 historical orders
```

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Create a Supabase project** at [supabase.com](https://supabase.com) (free tier is enough).

3. **Run the schema.** Open the Supabase SQL editor and run the contents of `supabase/schema.sql`.
   This creates all tables and seeds the 4 platform rows.

4. **Copy environment variables**
   ```bash
   cp .env.example .env.local
   ```
   Fill in `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and
   `SUPABASE_SERVICE_ROLE_KEY` from your Supabase project's API settings. `RESEND_API_KEY` is
   optional — leave it blank to run with mocked emails.

5. **Seed demo data**
   ```bash
   npm run seed
   ```
   This inserts ~18 phone-accessory products (with a couple deliberately low/out of stock) and
   65 historical orders spread across all 4 platforms, every status, and the last 30 days —
   including 1-2 orders flagged for oversell.

6. **Run the app**
   ```bash
   npm run dev
   ```
   Visit `http://localhost:3000`.

### Running without Supabase credentials

`npm run dev` and `npm run build` both succeed with **no** `.env.local` at all — the Supabase
client is constructed against a placeholder URL so the app boots and every page renders. API
routes that touch the database will return a friendly error until real credentials are supplied;
this is intentional so a code reviewer can inspect and run the app without provisioning infra.

## Try the simulator

Once seeded, open `/dashboard/simulator` and click any "Simulate X Order" button, or "Simulate
Bulk 10x". Each click builds a realistic fake payload for that platform, POSTs it to the real
`/api/webhooks/[platform]` endpoint, and you'll see the resulting order appear in `/dashboard`
seconds later — inventory deducted, oversell flag set if applicable.

## Case study template (for portfolio write-up)

**Problem:** Multi-channel sellers manually re-key orders from 3-4 seller centers into one
fulfillment workflow, causing missed orders, inventory desync, and oversells.

**Solution:** A single ingestion pipeline that normalizes every channel's webhook shape into one
schema, deducts inventory atomically per order, flags oversells the instant they occur, and gives
ops one dashboard instead of four browser tabs.

**Architecture decisions:**
- Normalization is isolated in one pure function per platform (`lib/normalizeOrder.ts`) — adding a
  5th platform means writing one function, not touching any downstream code.
- The order-intake pipeline (`lib/orderService.ts`) is shared between real webhooks and the
  simulator, so demo behavior and production behavior are provably identical.
- Idempotency is enforced at the DB level (`unique(platform_id, platform_order_id)`), so webhook
  retries never double-create orders.

**What I'd do next in production:** add per-platform webhook signature verification, a queue
(e.g. Supabase Edge Functions + a message queue) to decouple ingestion from processing, and
row-level security policies scoped to a merchant/tenant id.

## TODO for the user (Victor)

- [ ] Create a Supabase project and run `supabase/schema.sql`
- [ ] Fill in `.env.local` with your Supabase URL/keys
- [ ] Run `npm run seed` to populate demo data
- [ ] (Optional) Add a `RESEND_API_KEY` to send real confirmation emails
- [ ] Deploy to Vercel and set the same env vars there
