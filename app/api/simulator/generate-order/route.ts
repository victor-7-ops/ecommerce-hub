import { NextRequest, NextResponse } from "next/server";
import { generateFakeOrder } from "@/lib/platformSimulator";
import type { PlatformName } from "@/lib/types";

const PLATFORMS: PlatformName[] = ["shopify", "lazada", "tiktok", "facebook"];

function baseUrl(req: NextRequest) {
  return req.nextUrl.origin;
}

async function fireOne(req: NextRequest, platform: PlatformName) {
  const payload = generateFakeOrder(platform);
  const res = await fetch(`${baseUrl(req)}/api/webhooks/${platform}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = await res.json();
  return { platform, status: res.status, body };
}

/**
 * POST /api/simulator/generate-order
 * body: { platform?: "shopify"|"lazada"|"tiktok"|"facebook", bulk?: number }
 * If `platform` omitted, a random platform is chosen. `bulk` fires N orders
 * across random platforms (used by "Simulate Bulk 10x").
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const bulk: number = Number(body.bulk) || 1;
    const forcedPlatform: PlatformName | undefined = body.platform;

    const results = [];
    for (let i = 0; i < bulk; i++) {
      const platform = forcedPlatform ?? PLATFORMS[Math.floor(Math.random() * PLATFORMS.length)];
      results.push(await fireOne(req, platform));
    }

    return NextResponse.json({ ok: true, results }, { status: 200 });
  } catch (err: any) {
    console.error("[simulator] error", err);
    return NextResponse.json({ error: err?.message ?? "Simulation failed" }, { status: 500 });
  }
}
