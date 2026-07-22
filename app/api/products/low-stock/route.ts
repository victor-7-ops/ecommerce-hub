import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabaseClient";

export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest) {
  try {
    const db = getServiceClient();
    const { data, error } = await db
      .from("products")
      .select("*")
      .order("current_stock", { ascending: true });

    if (error) throw error;

    const lowStock = ((data ?? []) as any[]).filter((p) => p.current_stock <= p.reorder_threshold);
    return NextResponse.json({ products: lowStock });
  } catch (err: any) {
    console.error("[GET /api/products/low-stock] error", err);
    return NextResponse.json({ error: err?.message ?? "Failed to fetch low-stock products" }, { status: 500 });
  }
}
