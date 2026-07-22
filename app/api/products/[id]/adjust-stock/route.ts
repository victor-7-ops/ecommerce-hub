import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabaseClient";

/**
 * POST /api/products/:id/adjust-stock
 * body: { changeQty: number, reason?: string }
 * changeQty can be positive (restock) or negative (correction/damage/etc).
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const db = getServiceClient();
    const { changeQty, reason } = await req.json();

    if (typeof changeQty !== "number" || changeQty === 0) {
      return NextResponse.json({ error: "changeQty must be a non-zero number" }, { status: 400 });
    }

    const { data: product, error: fetchErr } = await db
      .from("products")
      .select("id, current_stock")
      .eq("id", params.id)
      .single();

    if (fetchErr || !product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const newStock = product.current_stock + changeQty;

    const { error: updateErr } = await db
      .from("products")
      .update({ current_stock: newStock })
      .eq("id", params.id);

    if (updateErr) throw updateErr;

    await db.from("inventory_log").insert({
      product_id: params.id,
      change_qty: changeQty,
      reason: reason || "manual_adjust",
    });

    return NextResponse.json({ ok: true, newStock });
  } catch (err: any) {
    console.error("[POST /api/products/:id/adjust-stock] error", err);
    return NextResponse.json({ error: err?.message ?? "Failed to adjust stock" }, { status: 500 });
  }
}
