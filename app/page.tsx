import Link from "next/link";
import { ArrowRight, GitMerge, PackageCheck, Zap, LineChart } from "lucide-react";

const PLATFORMS = [
  { name: "Shopify", color: "bg-green-600" },
  { name: "Lazada", color: "bg-orange-500" },
  { name: "TikTok Shop", color: "bg-gray-900" },
  { name: "Facebook Shop", color: "bg-blue-600" },
];

const FEATURES = [
  {
    icon: GitMerge,
    title: "Order Normalization",
    desc: "Every platform ships webhooks with different field names and nesting. A single normalization layer maps them all into one canonical schema.",
  },
  {
    icon: PackageCheck,
    title: "Automated Inventory Sync",
    desc: "Every incoming order deducts stock in real time and flags oversells the moment they happen — no manual reconciliation across channels.",
  },
  {
    icon: Zap,
    title: "Platform Simulator",
    desc: "No live API keys needed to see the pipeline work — simulate realistic orders from each channel and watch them flow end-to-end.",
  },
  {
    icon: LineChart,
    title: "Unified Analytics",
    desc: "Revenue trend, orders-by-platform, and top-selling SKUs aggregated across every channel in one dashboard.",
  },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <header className="max-w-6xl mx-auto px-6 py-6 flex items-center justify-between">
        <span className="font-semibold text-slate-900">E-Commerce Order Automation Hub</span>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 text-white px-4 py-2 text-sm font-medium hover:bg-slate-800"
        >
          Open Dashboard <ArrowRight className="h-4 w-4" />
        </Link>
      </header>

      <section className="max-w-4xl mx-auto px-6 pt-16 pb-12 text-center">
        <span className="inline-block rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 mb-5">
          Portfolio demo · simulated platform integrations
        </span>
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900">
          One inbox for orders from every channel you sell on.
        </h1>
        <p className="mt-5 text-lg text-slate-600 max-w-2xl mx-auto">
          A single pipeline that ingests, normalizes, and fulfills orders from Shopify, Lazada,
          TikTok Shop, and Facebook Shop — with automatic inventory sync and oversell detection.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 text-white px-5 py-2.5 text-sm font-medium hover:bg-slate-800"
          >
            View Live Dashboard <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/dashboard/simulator"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Simulate an Order
          </Link>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-center gap-3">
          {PLATFORMS.map((p) => (
            <span
              key={p.name}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-sm font-medium text-slate-700 shadow-sm"
            >
              <span className={`h-2 w-2 rounded-full ${p.color}`} />
              {p.name}
            </span>
          ))}
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6 py-16 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {FEATURES.map(({ icon: Icon, title, desc }) => (
          <div key={title} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="h-9 w-9 rounded-lg bg-slate-900 text-white flex items-center justify-center mb-3">
              <Icon className="h-4.5 w-4.5" />
            </div>
            <h3 className="font-semibold text-slate-900 text-sm">{title}</h3>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{desc}</p>
          </div>
        ))}
      </section>

      <section className="max-w-4xl mx-auto px-6 pb-20">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          <strong>Honest note:</strong> the platform webhooks here are simulated for portfolio
          purposes — no live Shopify/Lazada/TikTok/Facebook accounts are connected. The value
          being demonstrated is the normalization and aggregation architecture: the same
          normalize → persist → deduct-inventory → notify pipeline would accept real webhook
          payloads from each platform's actual API with no changes to the downstream system.
        </div>
      </section>

      <footer className="max-w-6xl mx-auto px-6 py-8 text-center text-xs text-slate-400">
        Built with Next.js 14, Supabase, and Tailwind CSS.
      </footer>
    </main>
  );
}
