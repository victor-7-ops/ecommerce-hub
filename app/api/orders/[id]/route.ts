import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabaseClient";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const db = getServiceClient();

    const { data: order, error } = await db
      .from("orders")
      .select("*, platforms(name, display_name, color_code)")
      .eq("id", params.id)
      .single();

    if (error || !order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const { data: items } = await db
      .from("order_items")
      .select("*, products(sku, product_name)")
      .eq("order_id", params.id);

    return NextResponse.json({ order, items: items ?? [] });
  } catch (err: any) {
    console.error("[GET /api/orders/:id] error", err);
    return NextResponse.json({ error: err?.message ?? "Failed to fetch order" }, { status: 500 });
  }
}
