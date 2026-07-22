import { NextRequest, NextResponse } from "next/server";
import { normalizeOrder } from "@/lib/normalizeOrder";
import { processIncomingOrder } from "@/lib/orderService";
import type { PlatformName } from "@/lib/types";

const VALID_PLATFORMS: PlatformName[] = ["shopify", "lazada", "tiktok", "facebook"];

export async function POST(
  req: NextRequest,
  { params }: { params: { platform: string } }
) {
  const platform = params.platform as PlatformName;

  if (!VALID_PLATFORMS.includes(platform)) {
    return NextResponse.json(
      { error: `Unsupported platform "${params.platform}"` },
      { status: 400 }
    );
  }

  try {
    const payload = await req.json();
    const normalized = normalizeOrder(platform, payload);
    const result = await processIncomingOrder(normalized);

    return NextResponse.json(
      {
        ok: true,
        orderId: result.orderId,
        deduped: result.deduped,
        oversellFlag: result.oversellFlag ?? false,
      },
      { status: 200 }
    );
  } catch (err: any) {
    console.error(`[webhook:${platform}] error`, err);
    return NextResponse.json(
      { error: err?.message ?? "Failed to process webhook" },
      { status: 500 }
    );
  }
}
