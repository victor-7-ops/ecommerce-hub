# PLAN.md — path to deployed, client-ready

Checklist from "portfolio-demo-in-mock-mode" (current state) to "deployed and case-study-ready".
See `CLAUDE.md` for architecture context before touching the mock-vs-real-Supabase branching.

## Done

- [x] Core pipeline: platform simulator → webhook normalization → order intake → inventory
      deduction → oversell detection → mocked email notification
- [x] Dashboard: orders table with platform/status/search filters, pagination
- [x] Order detail: items, shipping address, status update flow, tracking/courier entry,
      printable packing slip, raw payload viewer, oversell banner
- [x] Inventory page: stock levels, low/critical/ok badges, +1/-1/+20 stock adjustment
- [x] Analytics page: revenue/orders/low-stock/oversell stat tiles, orders-by-platform pie
      chart, 30-day revenue trend line chart, top-SKUs-by-revenue table
- [x] Simulator page: single-platform buttons + bulk-10x, live activity log linking to
      created orders
- [x] Landing page with feature overview and honest "simulated integration" framing
- [x] **Zero-configuration mock mode**: in-memory mock database (`lib/mockDb.ts`) so
      `npm install && npm run dev` works end-to-end — including the simulator — with no
      `.env.local` at all. Auto-seeds 4 platforms, 18 products, 65 historical orders on boot.
- [x] `npm run build` succeeds cold (verified against a from-scratch checkout)
- [x] Full click-through QA pass of every page and the simulate → dashboard → inventory →
      analytics flow, in mock mode, with zero console/server errors
- [x] `CLAUDE.md` written for cold pickup by a future agent session

## Open — required before this is a real, deployable product

- [ ] **Create a Supabase project** at supabase.com (free tier is enough)
- [ ] **Run `supabase/schema.sql`** in that project's SQL editor (creates tables + seeds the
      4 platform rows)
- [ ] **Fill `.env.local`** from `.env.example` with the real project's
      `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
      — this alone flips `isSupabaseConfigured` true and switches every API route off the
      mock DB onto the real one, no code changes needed
- [ ] **Seed the real DB**: `npx tsx scripts/seed.ts` (products + 65 historical orders)
- [ ] **(Optional) Add `RESEND_API_KEY`** if you want real confirmation/status-update emails
      instead of console-logged mocks
- [ ] **Deploy to Vercel**: `vercel` / connect the GitHub repo, set the same env vars in the
      Vercel project settings (Production + Preview)
- [ ] **Smoke-test the deployed URL**: repeat the simulate → dashboard → inventory → analytics
      click-through against production before sharing the link anywhere
- [ ] **Record a demo video** (60–90s): landing page → simulate 2-3 orders live → show them
      in the dashboard → open one, update its status, print the packing slip → inventory page
      → analytics page. This is the single highest-leverage portfolio asset for this project.
- [ ] **Take screenshots** for the portfolio site: landing page, dashboard (orders table),
      order detail, inventory, analytics. Capture with a few simulated orders already present
      so the UI isn't empty.
- [ ] **Fill in the README's "Case study template" section** (`README.md`, near the bottom) —
      it's currently a template/skeleton; write the real problem/solution/architecture-decisions
      narrative once the deployed version exists to reference
- [ ] **Add to portfolio site** with a link to the deployed app, the demo video, and the
      GitHub repo (`https://github.com/victor-7-ops/ecommerce-hub`)

## Not planned (explicitly out of scope, keep honest in any write-up)

- No real Shopify/Lazada/TikTok/Facebook developer app integrations — would require approved
  developer accounts and live store credentials; the webhook endpoints are real and
  spec-accurate, only the traffic source is simulated
- No auth / multi-tenant support — this is a single-merchant demo
- No per-platform webhook signature verification (mentioned as a "what I'd do next in
  production" item in the README's case study section)
