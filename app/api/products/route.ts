import { NextRequest, NextResponse } from "next/server";
import { getServiceClient } from "@/lib/supabaseClient";

export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest) {
  try {
    const db = getServiceClient();
    const { data, error } = await db.from("products").select("*").order("product_name");
    if (error) throw error;
    return NextResponse.json({ products: data ?? [] });
  } catch (err: any) {
    console.error("[GET /api/products] error", err);
    return NextResponse.json({ error: err?.message ?? "Failed to fetch products" }, { status: 500 });
  }
}
